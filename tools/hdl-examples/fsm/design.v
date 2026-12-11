// Moore state machine that spots the bit pattern 1-0-1
// in a serial input. Overlaps count: 10101 holds two.
module detect101 (
  input  wire clk,
  input  wire rst,
  input  wire x,
  output wire found
);
  localparam IDLE = 2'd0, GOT1 = 2'd1,
             GOT10 = 2'd2, GOT101 = 2'd3;
  reg [1:0] state;

  always @(posedge clk) begin
    if (rst)
      state <= IDLE;
    else
      case (state)
        IDLE:   if (x)  state <= GOT1;
        GOT1:   if (!x) state <= GOT10;
        GOT10:  state <= x ? GOT101 : IDLE;
        GOT101: state <= x ? GOT1 : GOT10;
      endcase
  end

  // Moore output: depends on the state only
  assign found = (state == GOT101);
endmodule
