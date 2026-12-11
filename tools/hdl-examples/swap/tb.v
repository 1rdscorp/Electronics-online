// Testbench: load 3 and 5, then let both try to swap
`timescale 1ns/1ps
module swap_tb;
  reg        clk = 0, load = 1;
  wire [3:0] p, q, r, s;

  swap dut (.clk(clk), .load(load),
            .p(p), .q(q), .r(r), .s(s));

  always #5 clk = ~clk;
  initial #10 load = 0;

  always @(negedge clk)
    $display("p=%0d q=%0d   r=%0d s=%0d", p, q, r, s);
endmodule
