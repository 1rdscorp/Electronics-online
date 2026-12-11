// Testbench: feeds a bit stream and predicts the output
`timescale 1ns/1ps
module detect101_tb;
  reg  [15:0] stream = 16'b0101101001010110;
  reg  [2:0]  last3 = 3'b000;
  reg         clk = 0, rst = 0, x = 0;
  wire        found;
  integer     i;
  integer     errors = 0;

  detect101 dut (.clk(clk), .rst(rst), .x(x), .found(found));

  always #5 clk = ~clk;

  initial begin
    rst = 1;
    #20 rst = 0;
    for (i = 15; i >= 0; i = i - 1) begin
      x = stream[i];
      #10;                            // one rising edge
      last3 = {last3[1:0], stream[i]};
      if (found !== (last3 == 3'b101)) begin
        $display("FAIL: wrong output after bit %0d", 15 - i);
        errors = errors + 1;
      end
    end
    $display("Detector test done: %0d errors", errors);
    $finish;
  end
endmodule
