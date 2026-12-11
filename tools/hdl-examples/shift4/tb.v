// Testbench: shifts in a bit pattern, then checks q
`timescale 1ns/1ps
module shift4_tb;
  reg  [7:0] pattern = 8'b1011_0000;
  reg        clk = 0, rst = 0, din = 0;
  wire [3:0] q;
  integer    i;

  shift4 dut (.clk(clk), .rst(rst), .din(din), .q(q));

  always #5 clk = ~clk;

  initial begin
    rst = 1;
    #20 rst = 0;
    for (i = 7; i >= 0; i = i - 1) begin   // leftmost bit first
      din = pattern[i];
      #10;                                 // one rising edge
      if (i == 4 && q !== 4'b1011)
        $display("FAIL: q should be 1011 after four bits");
    end
    if (q !== 4'b0000)
      $display("FAIL: q should be 0000 at the end");
    $display("Shift test finished");
    $finish;
  end
endmodule
